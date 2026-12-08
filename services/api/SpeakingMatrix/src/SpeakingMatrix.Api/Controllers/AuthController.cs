using SpeakingMatrix.Application.Commands.Auth;
using SpeakingMatrix.Application.DTOs.Request;
using SpeakingMatrix.Application.DTOs.Request.Auth;
using SpeakingMatrix.Application.DTOs.Response.Auth;
using SpeakingMatrix.Application.Helpers;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SpeakingMatrix.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : BaseApiController
    {
        public IMediator mediator;

        public AuthController(IMediator mediator)
        {
            this.mediator = mediator;
        }

        [AllowAnonymous]
        [HttpPost]
        [Route("register")]
        public async Task<IActionResult> Register([FromBody] BaseRequest<RegisterDto> requestModel)
        {
            InjectMetaIfMissing(requestModel);

            RegisterResponseDto response = await this.mediator.Send(new RegisterCommand
            {
                Username = requestModel.Payload.username,
                Password = requestModel.Payload.password
            });

            return Ok(ResponseHelper.Success(response));
        }

        [AllowAnonymous]
        [HttpPost]
        [Route("login")]
        public async Task<IActionResult> Login([FromBody] BaseRequest<LoginDto> requestModel)
        {
            InjectMetaIfMissing(requestModel);

            LoginResponseDto response = await this.mediator.Send(new LoginCommand { 
                Username = requestModel.Payload.username,
                Password = requestModel.Payload.password
            });

            return Ok(ResponseHelper.Success(response));
        }

        [HttpPost]
        [Route("refresh")]
        public async Task<IActionResult> Refresh([FromBody] BaseRequest<RefreshTokenDto> requestModel)
        {
            InjectMetaIfMissing(requestModel);

            RefreshTokenResponseDto response = await this.mediator.Send(new RefreshTokenCommand(requestModel.Payload.RefreshToken));

            return Ok(ResponseHelper.Success(response));
        }
    }
}
